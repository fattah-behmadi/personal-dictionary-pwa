import {useReportsController,type ReportsOptions} from '../../controllers/reports/useReportsController';
import {ReportsPage} from '../../views/pages/reports/ReportsPage';
export function Reports(props:ReportsOptions){const viewModel=useReportsController(props);return <ReportsPage {...viewModel}/>;}
