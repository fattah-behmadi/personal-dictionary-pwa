import type {FileGateway} from '../../models/device/BrowserServices';
export const browserFiles:FileGateway={downloadText(content,filename){const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));try{const a=document.createElement('a');a.href=url;a.download=filename;a.click();}finally{URL.revokeObjectURL(url);}}};
