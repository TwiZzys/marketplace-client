import { BrowserRouter } from 'react-router-dom';

import ReactDOM from 'react-dom/client';

import App from './App';

import '@scss/main.scss';

const rootElement = document.getElementById('root');
if (!rootElement) {
	throw new Error('Root element #root not found');
}

ReactDOM.createRoot(rootElement).render(
	<BrowserRouter>
		<App />
	</BrowserRouter>,
);
