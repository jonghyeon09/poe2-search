import { convertAll } from '../data/convert';
import { serve } from './rpc';

serve((name) => (name === 'convert' ? convertAll : undefined));
