import networkx as nx
from .security import compute_blind_index, mask_identifier, normalize_identifier


def build_fraud_graph(conn) -> nx.Graph:
    """
    Construct a heterogeneous NetworkX Fraud Intelligence Graph linking:
    - Phone / MFS / Bank entities
    - Phishing URL / Domain nodes
    - Scam Script Cluster nodes
    - Co-reported secondary mule accounts
    Excludes QUARANTINED_BRIGADING and REJECTED reports so fake attacks cannot pollute the graph.
    """
    G = nx.Graph()

    entities = {row["id"]: dict(row) for row in conn.execute("SELECT * FROM entities").fetchall()}
    blind_to_entity = {e["blind_index"]: e for e in entities.values()}

    # Count valid independent reports per entity for base node strength
    rep_rows = conn.execute(
        """
        SELECT r.*, u.silent_trust_weight
        FROM reports r
        JOIN users u ON u.id = r.reporter_id
        WHERE r.status NOT IN ('QUARANTINED_BRIGADING', 'REJECTED')
        """
    ).fetchall()

    ind_by_entity: dict[int, set[int]] = {}
    for r in rep_rows:
        ind_by_entity.setdefault(r["entity_id"], set()).add(r["reporter_id"])

    for eid, ent in entities.items():
        node_key = f"ent:{ent['blind_index'][:14]}"
        ind_n = len(ind_by_entity.get(eid, set()))
        G.add_node(
            node_key,
            entity_id=eid,
            blind_index=ent["blind_index"],
            label=ent["masked_display"],
            node_type=ent["entity_type"],
            provider=ent["primary_provider"],
            independent_reports=ind_n,
            authoritative=bool(ent["authoritative_confirmed"]),
        )

    for r in rep_rows:
        ent = entities.get(r["entity_id"])
        if not ent:
            continue
        src_node = f"ent:{ent['blind_index'][:14]}"

        # 1. Link reported phishing URL domain
        if r["linked_url_domain"]:
            dom_canon, _ = normalize_identifier(r["linked_url_domain"], "URL")
            dom_bidx = compute_blind_index(dom_canon)
            if dom_bidx in blind_to_entity:
                dom_ent = blind_to_entity[dom_bidx]
                url_node = f"ent:{dom_ent['blind_index'][:14]}"
            else:
                url_node = f"url:{dom_bidx[:14]}"
                if not G.has_node(url_node):
                    G.add_node(
                        url_node,
                        entity_id=None,
                        blind_index=dom_bidx,
                        label=dom_canon,
                        node_type="URL",
                        provider="Web",
                        independent_reports=1,
                        authoritative=False,
                    )
            if src_node != url_node:
                prev_w = G[src_node][url_node]["weight"] if G.has_edge(src_node, url_node) else 0
                G.add_edge(
                    src_node,
                    url_node,
                    relation="SHARED_PHISHING_URL",
                    explanation=f"Co-appeared with phishing domain {dom_canon}",
                    weight=prev_w + 1,
                )

        # 2. Link secondary co-reported mule account/number
        if r["linked_secondary_number"]:
            sec_canon, sec_type = normalize_identifier(r["linked_secondary_number"])
            sec_bidx = compute_blind_index(sec_canon)
            sec_masked = mask_identifier(sec_canon, sec_type)
            if sec_bidx in blind_to_entity:
                sec_node = f"ent:{sec_bidx[:14]}"
            else:
                sec_node = f"ent:{sec_bidx[:14]}"
                if not G.has_node(sec_node):
                    G.add_node(
                        sec_node,
                        entity_id=None,
                        blind_index=sec_bidx,
                        label=sec_masked,
                        node_type=sec_type,
                        provider="MFS Mule",
                        independent_reports=0,
                        authoritative=False,
                    )
            if src_node != sec_node:
                prev_w = G[src_node][sec_node]["weight"] if G.has_edge(src_node, sec_node) else 0
                G.add_edge(
                    src_node,
                    sec_node,
                    relation="CO_REPORTED_MULE",
                    explanation="Referenced together in cash-out / payment redirect chain",
                    weight=prev_w + 1,
                )

        # 3. Link shared scam-script template cluster
        if r["script_cluster_id"]:
            sc_node = f"script:{r['script_cluster_id']}"
            if not G.has_node(sc_node):
                G.add_node(
                    sc_node,
                    entity_id=None,
                    blind_index=sc_node,
                    label=f"Script: {r['script_cluster_id']}",
                    node_type="SCRIPT_CLUSTER",
                    provider="AI NLP Cluster",
                    independent_reports=1,
                    authoritative=False,
                )
            prev_w = G[src_node][sc_node]["weight"] if G.has_edge(src_node, sc_node) else 0
            G.add_edge(
                src_node,
                sc_node,
                relation="MATCHING_SCAM_SCRIPT",
                explanation=f"Matches recurring scam narrative template ({r['script_cluster_id']})",
                weight=prev_w + 1,
            )

    return G


def get_entity_graph_context(G: nx.Graph, blind_index: str) -> dict:
    """
    Compute 1-hop and 2-hop Indirect Network Risk Propagation S_graph in [0, 1]
    for Zero-Day burner catch + return Cytoscape mini-subgraph around queried identifier.
    """
    target_node = None
    for n, attrs in G.nodes(data=True):
        if attrs.get("blind_index") == blind_index:
            target_node = n
            break

    if not target_node:
        return {
            "s_graph": 0.0,
            "linked_entities": [],
            "shared_urls": [],
            "ring_size": 0,
            "subgraph": {"nodes": [], "edges": []},
        }

    # Gather 2-hop ego subgraph
    ego = nx.ego_graph(G, target_node, radius=2)
    comp = nx.node_connected_component(G, target_node)

    linked_entities = []
    shared_urls = []
    propagation_signal = 0.0

    for nb in ego.nodes():
        if nb == target_node:
            continue
        attrs = G.nodes[nb]
        dist = nx.shortest_path_length(ego, target_node, nb)
        ntype = attrs.get("node_type")
        ind_rep = int(attrs.get("independent_reports", 0))

        if ntype == "URL":
            shared_urls.append(attrs["label"])
            propagation_signal += 0.55 if dist == 1 else 0.30
        elif ntype in ("PHONE_MFS", "BANK") and ind_rep >= 2:
            linked_entities.append(attrs["label"])
            propagation_signal += (0.45 * min(2, ind_rep)) / float(dist)
        elif ntype == "SCRIPT_CLUSTER" and G.degree(nb) >= 2:
            propagation_signal += 0.25 / float(dist)

    s_graph = round(min(1.0, propagation_signal), 3)

    return {
        "s_graph": s_graph,
        "linked_entities": list(dict.fromkeys(linked_entities)),
        "shared_urls": list(dict.fromkeys(shared_urls)),
        "ring_size": len(comp),
        "subgraph": serialize_cytoscape_graph(ego, focus_node=target_node),
    }


def serialize_cytoscape_graph(G: nx.Graph, focus_node: str | None = None) -> dict:
    """Export NetworkX graph to Cytoscape.js format with syndicate ring clustering & centrality."""
    if G.number_of_nodes() == 0:
        return {"nodes": [], "edges": [], "rings": []}

    centrality = nx.degree_centrality(G) if G.number_of_nodes() > 1 else {n: 1.0 for n in G.nodes()}

    # Identify multi-entity fraud rings (connected components with >= 3 nodes)
    rings = []
    node_to_ring = {}
    ring_idx = 1
    for comp in sorted(nx.connected_components(G), key=len, reverse=True):
        if len(comp) >= 3:
            ring_id = f"RING-{ring_idx:02d}"
            ring_idx += 1
            members = [G.nodes[n].get("label", n) for n in comp]
            urls = [G.nodes[n].get("label") for n in comp if G.nodes[n].get("node_type") == "URL"]
            phones = [G.nodes[n].get("label") for n in comp if G.nodes[n].get("node_type") in ("PHONE_MFS", "BANK")]
            for n in comp:
                node_to_ring[n] = ring_id
            rings.append(
                {
                    "ring_id": ring_id,
                    "node_count": len(comp),
                    "phone_mfs_count": len(phones),
                    "phishing_domains": urls,
                    "sample_members": members[:5],
                }
            )

    cy_nodes = []
    for n, attrs in G.nodes(data=True):
        ind_rep = int(attrs.get("independent_reports", 0))
        ntype = attrs.get("node_type", "PHONE_MFS")
        if ntype == "URL":
            severity = "RED"
        elif ind_rep >= 3 or attrs.get("authoritative"):
            severity = "RED"
        elif ind_rep >= 2 or (ind_rep == 0 and n in node_to_ring):
            severity = "ORANGE"
        elif ind_rep == 1:
            severity = "YELLOW"
        else:
            severity = "GREEN"

        cy_nodes.append(
            {
                "data": {
                    "id": n,
                    "label": attrs.get("label", n),
                    "node_type": ntype,
                    "provider": attrs.get("provider", ""),
                    "independent_reports": ind_rep,
                    "severity": severity,
                    "ring_id": node_to_ring.get(n),
                    "centrality": round(float(centrality.get(n, 0.0)), 3),
                    "is_focus": n == focus_node,
                }
            }
        )

    cy_edges = []
    for idx, (u, v, eattrs) in enumerate(G.edges(data=True)):
        cy_edges.append(
            {
                "data": {
                    "id": f"e{idx}",
                    "source": u,
                    "target": v,
                    "relation": eattrs.get("relation", "LINKED"),
                    "explanation": eattrs.get("explanation", ""),
                    "weight": int(eattrs.get("weight", 1)),
                }
            }
        )

    return {"nodes": cy_nodes, "edges": cy_edges, "rings": rings}
