import {useAssistantController,type AssistantOptions} from '../../controllers/assistant/useAssistantController';
import {AssistantPage} from '../../views/pages/assistant/AssistantPage';
export function Assistant(props:AssistantOptions){const viewModel=useAssistantController(props);return <AssistantPage {...viewModel}/>;}
