import { Header } from '@/components/';
import { useSvgSprite } from '@/hooks/';

export default function App() {
	useSvgSprite(); // інжект спрайту на сторінку якщо потрібно

	return (
		<div className="container">
			<Header />
		</div>
	);
}
