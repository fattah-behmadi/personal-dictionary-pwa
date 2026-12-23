import {useEditorController,type EditorOptions} from '../../controllers/editor/useEditorController';
import {EditorPage} from '../../views/pages/editor/EditorPage';
export function Editor(props:EditorOptions){const viewModel=useEditorController(props);return <EditorPage {...viewModel}/>;}
