import type {ReactNode} from 'react';
import type {Example} from '../../models/library/records';
/** View composition slot; controllers never construct JSX. */
export type ExampleRenderer=(example:Example,terms?:string[],reason?:string)=>ReactNode;
