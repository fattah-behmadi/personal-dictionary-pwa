import type { ComponentPropsWithRef } from 'react';
export function Input(props:ComponentPropsWithRef<'input'>){return <input dir={props.type==='url'?'ltr':'auto'} {...props}/>;}
export function TextArea(props:ComponentPropsWithRef<'textarea'>){return <textarea dir="auto" {...props}/>;}
export function Select(props:ComponentPropsWithRef<'select'>){return <select {...props}/>;}
