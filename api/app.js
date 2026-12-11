import express from 'express';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import router from './routes/index.js';

const app = express();

app.use(express.static(fileURLToPath(new URL('../client', import.meta.url))));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.set('view engine', 'ejs');
app.set('views', fileURLToPath(new URL('./views', import.meta.url)));
app.use('/', router);

app.use((req, res) => {
    res.status(404).render('404', { title: 'Page not found', user: req.user || null });
});

export default app;
