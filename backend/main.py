from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
import networkx as nx
import time
import asyncio

app = FastAPI()

# IMPORTANT : Autoriser Angular à parler au serveur
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Modèles de Données ---
class Node(BaseModel):
    id: str
    type: str
    data: Dict = {}

class Edge(BaseModel):
    source: str
    target: str

class Workflow(BaseModel):
    nodes: List[Node]
    edges: List[Edge]

# --- Route de Simulation ---
@app.post("/run-simulation")
async def run_simulation(workflow: Workflow):
    G = nx.DiGraph()
    
    # 1. Construire le graphe
    for node in workflow.nodes:
        G.add_node(node.id, type=node.type)
    for edge in workflow.edges:
        G.add_edge(edge.source, edge.target)

    # 2. Vérifier les boucles (DAG)
    if not nx.is_directed_acyclic_graph(G):
        raise HTTPException(status_code=400, detail="Cycle détecté ! Le graphe doit être acyclique.")

    # 3. Calculer l'ordre (Tri Topologique)
    try:
        execution_order = list(nx.topological_sort(G))
    except:
         raise HTTPException(status_code=400, detail="Erreur de tri.")

    # 4. Simuler l'exécution
    results = []
    print(f"Lancement calcul... Ordre : {execution_order}")
    
    for node_id in execution_order:
        await asyncio.sleep(1) # Simulation du temps de calcul
        results.append({"id": node_id, "status": "OK"})
    
    return {"status": "success", "order": execution_order, "results": results}
