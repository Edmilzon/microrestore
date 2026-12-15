import {endpoint} from '../utils/response.js';
import {catalog} from '../services/catalog.js';
import {TYPES} from '../algorithms/masks.js';
export default endpoint({GET: () => Response.json({
  ...catalog(), width:256, height:256, mask_types:[...TYPES,'custom']
})},{frontend:true});
