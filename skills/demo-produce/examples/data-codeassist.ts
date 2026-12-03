// Real CodeAssist results on the indexed open-source eShop repo, captured by tools/codeassist_probe.py
// (raw outputs: public/data/codeassist/*.json). Nothing here is invented: counts, files and line numbers are
// exactly what the tools returned; only the answer phrasing is written for the video.

import type {ChatTurn} from '../components/ChatPanel';
export type {ChatTurn};

export const GRAPH_STATS = {files: 880, classes: 352, methods: 788, comments: 1215, dependencyEdges: 850};

export const BLAST_RADIUS: ChatTurn = {
  server: 'CodeAssist',
  question: 'What breaks if I change the ClientApp Services module?',
  tool: {
    name: 'find_affected_nodes',
    args: 'node_id="using eShop.ClientApp.Services", direction="in"',
    result: '15 affected files · depth 1 · via DEPENDS_ON',
  },
  answer: [
    {text: '15 files depend on it directly:'},
    {text: 'App shell & startup', cite: 'App.xaml.cs · AppShell.xaml.cs · MauiProgram.cs'},
    {text: '12 view models, incl.', cite: 'BasketViewModel.cs · CheckoutViewModel.cs · CatalogViewModel.cs'},
    {text: 'Test basket and checkout flows before shipping.'},
  ],
};

export const ASK_ORDER: ChatTurn = {
  server: 'CodeAssist',
  question: 'How is a new order created in eShop?',
  tool: {
    name: 'semantic_code_search',
    args: 'query="how is a new order created and validated"',
    result: '8 matches from code comments & docstrings',
  },
  answer: [
    {text: 'Checkout builds the order', cite: 'ClientApp/ViewModels/CheckoutViewModel.cs:69'},
    {text: 'The Order aggregate validates each item', cite: 'Ordering.Domain/…/OrderAggregate/Order.cs:87'},
    {text: 'An OrderStarted event fires on creation', cite: 'Ordering.Domain/Events/OrderStartedDomainEvent.cs:5'},
  ],
};

export const STATS_TURN: ChatTurn = {
  server: 'CodeAssist',
  question: 'Give me an overview of this repository.',
  tool: {
    name: 'get_graph_statistics',
    args: '',
    result: `${GRAPH_STATS.files} files · ${GRAPH_STATS.classes} classes · ${GRAPH_STATS.methods} methods`,
  },
  answer: [
    {text: `${GRAPH_STATS.files} files, ${GRAPH_STATS.classes} classes and ${GRAPH_STATS.methods} methods indexed`},
    {text: `${GRAPH_STATS.comments.toLocaleString('en-US')} comments & docstrings searchable by meaning`},
  ],
};
