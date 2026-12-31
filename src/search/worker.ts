import type { Dataset } from '../data/types';
import { createEngine, type SearchEngine } from './engine';
import { serve } from './rpc';

let engine: SearchEngine | undefined;

const load = (d: Dataset) => {
  engine = createEngine(d);
};

serve((name) => (name === 'load' ? load : engine?.[name as keyof SearchEngine]));
