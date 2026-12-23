import type {ReactNode} from 'react';
export interface FieldProps {label:string;children:ReactNode;hint?:string;}
/** Wrapping label keeps input/textarea/select association native and accessible. */
export function Field({label,children,hint}:FieldProps){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;}
