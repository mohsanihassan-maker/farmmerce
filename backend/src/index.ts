import { app, ensureDefaultsInitialized } from './app';

const port = process.env.PORT || 3001;

app.listen(port, async () => {
    console.log(`Server running on http://localhost:${port}`);
    await ensureDefaultsInitialized();
});
