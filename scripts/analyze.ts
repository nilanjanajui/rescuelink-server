// Try the rules on a message: npm run analyze -- "pani gola porjonto, Sunamganj e atke achi"
import { analyze } from '../src/services/requestParsing';

const text = process.argv.slice(2).join(' ');
if (!text) throw new Error('Give a message to analyze');
console.log(JSON.stringify(analyze(text), null, 2));