import app from './index.js';

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`Khaata API running on http://localhost:${port}`));
