import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { VflowComponent, Node, Edge, Connection } from 'ngx-vflow';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, VflowComponent],
  template: `
    <div style="height: 100vh; display: flex; flex-direction: column; font-family: sans-serif;">
      
      <div style="padding: 15px; background: #2c3e50; color: white; display: flex; gap: 15px; align-items: center;">
        <h2 style="margin: 0; font-size: 1.2rem;">SimFlow</h2>
        
        <button (click)="addNode('Mesh')" style="cursor: pointer; padding: 5px 10px;">+ Maillage</button>
        <button (click)="addNode('Solver')" style="cursor: pointer; padding: 5px 10px;">+ Solveur</button>
        <button (click)="addNode('Analyse')" style="cursor: pointer; padding: 5px 10px;">+ Analyse</button>
        
        <div style="width: 1px; height: 20px; background: #555;"></div>

        <button (click)="autoConnect()" style="cursor: pointer; background: #e67e22; color: white; border: none; padding: 8px 15px; font-weight: bold; border-radius: 4px;">
          🔗 RELIER LA CHAÎNE
        </button>

        <div style="flex-grow: 1;"></div>
        
        <button (click)="runSimulation()" style="background: #27ae60; color: white; padding: 10px 20px; font-weight: bold; cursor: pointer; border: none; border-radius: 4px;">
          {{ loading ? 'CALCUL EN COURS...' : '▶ LANCER SIMULATION' }}
        </button>
      </div>

      <div style="flex-grow: 1; background: #ecf0f1; position: relative;">
        <vflow 
          [nodes]="nodes()" 
          [edges]="edges()"
          style="height: 100%">
        </vflow>

        <div style="position: absolute; bottom: 10px; left: 10px; color: #7f8c8d; font-size: 0.9rem;">
          Démo : Ajoutez plusieurs étapes puis cliquez sur "Relier la chaîne".
        </div>
      </div>

      <div *ngIf="result" style="padding: 20px; background: white; border-top: 4px solid #27ae60;">
        <h3 style="margin: 0 0 10px 0; color: #27ae60;">✔ Succès : Simulation Orchestrée</h3>
        <div style="background: #f1f8e9; padding: 10px; border-radius: 4px; font-family: monospace;">
          <strong>Ordre d'exécution calculé (Tri Topologique) :</strong><br>
          {{ result.execution_order | json }}
        </div>
      </div>
    </div>
  `
})
export class AppComponent {
  http = inject(HttpClient);
  
  nodes = signal<any[]>([]);
  edges = signal<any[]>([]);
  loading = false;
  result: any = null;

  // AJOUTER UNE BRIQUE
  addNode(textLabel: string) {
    // Calcul de la position automatique (décalage vers la droite)
    const index = this.nodes().length;
    const xPos = 50 + (index * 180); // 180px d'écart entre chaque boîte

    const newNode = {
      id: crypto.randomUUID(),
      point: { x: xPos, y: 150 }, // Centré en hauteur
      type: 'default',
      text: textLabel, // Compatibilité vflow
      label: textLabel, 
      data: { text: textLabel }
    };
    this.nodes.update(n => [...n, newNode]);
  }

  // FONCTION INTELLIGENTE (Relie A -> B -> C -> D...)
  autoConnect() {
    const currentNodes = this.nodes();
    if (currentNodes.length < 2) {
      alert("Ajoutez au moins 2 étapes pour créer une chaîne !");
      return;
    }

    // Réinitialise les connexions pour éviter les doublons
    this.edges.set([]);
    
    const newEdges = [];

    // Boucle pour relier chaque nœud au suivant
    for (let i = 0; i < currentNodes.length - 1; i++) {
      newEdges.push({
        id: crypto.randomUUID(),
        source: currentNodes[i].id,
        target: currentNodes[i+1].id,
        markers: { end: { type: 'arrow' } } // Flèche au bout
      });
    }

    this.edges.set(newEdges);
  }

  // ENVOI AU SERVEUR PYTHON
  runSimulation() {
    if (this.nodes().length === 0) return;
    this.loading = true;
    this.result = null; // Reset result
    
    const payload = {
      nodes: this.nodes().map(n => ({ id: n.id, type: n.text || n.label || 'Node' })),
      edges: this.edges().map(e => ({ source: e.source, target: e.target }))
    };

    this.http.post('http://127.0.0.1:8000/run-simulation', payload)
      .subscribe({
        next: (res) => { 
          this.result = res; 
          this.loading = false; 
        },
        error: (err) => { 
          alert('Erreur de communication avec le Backend Python (Vérifiez le terminal uvicorn)'); 
          this.loading = false; 
        }
      });
  }
}
