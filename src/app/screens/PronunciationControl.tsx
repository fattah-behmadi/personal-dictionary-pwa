import {usePronunciationController,type PronunciationOptions} from '../../controllers/pronunciation/usePronunciationController';
import {PronunciationView} from '../../views/organisms/pronunciation/Pronunciation';
export function Pronunciation(props:PronunciationOptions){const viewModel=usePronunciationController(props);return <PronunciationView {...viewModel}/>;}
