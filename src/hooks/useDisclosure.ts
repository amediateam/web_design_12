import { useState } from 'react';
// TODO: inferred from build — independently implemented menu state.
export function useDisclosure(){const [open,setOpen]=useState(false);return {open,toggle:()=>setOpen(v=>!v),close:()=>setOpen(false)};}
