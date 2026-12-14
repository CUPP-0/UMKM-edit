import { app } from '../src/app.js';

// Vercel menjalankan Express sebagai serverless function.
// Jangan import src/index.js karena file tersebut memanggil app.listen().
export default app;
