import { Route, Routes } from 'react-router-dom';

import { useSvgSprite } from '@hooks/';
import { MainLayout } from '@layouts/MainLayout';

import {Home, NotFound} from "@/pages";

export default function App() {
	useSvgSprite();

	return (
		<Routes>
			<Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
				<Route path="*" element={<NotFound />} />
			</Route>
		</Routes>
	);
}
