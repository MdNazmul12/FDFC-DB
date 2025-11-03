console.log('Starting server.js...');

const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;

app.use((req, res, next) => {
    console.log(`Received request: ${req.method} ${req.path}`);
    next();
});

app.use(cors());
app.use(express.json());

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

let db;

async function connectDB() {
    console.log("Attempting to connect to MongoDB...");
    try {
        await client.connect();
        db = client.db('mdt-data');
        console.log("Connected to MongoDB");

        const loginUsersCollection = db.collection('loginUsers');
        const userCount = await loginUsersCollection.countDocuments();
        if (userCount === 0) {
            await loginUsersCollection.insertOne({ 
                username: 'admin', 
                password: 'password', 
                securityQuestion: 'We need your number to proceed — could you confirm it?', 
                securityAnswer: 'admin' 
            });
            console.log("Initial admin user created.");
        }

    } catch (err) {
        console.error("Failed to connect to MongoDB. Error:", err);
        process.exit(1);
    }
}

async function startServer() {
    await connectDB();

    app.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, 'MDTapk v4.0.html'));
    });

    // API for dueEntries
    app.get('/api/due-entries', async (req, res) => {
        const entries = await db.collection('dueEntries').find({}).toArray();
        res.json(entries);
    });

    app.post('/api/due-entries', async (req, res) => {
        const newEntry = req.body;
        await db.collection('dueEntries').insertOne(newEntry);
        res.json(newEntry);
    });

    app.put('/api/due-entries/:id', async (req, res) => {
        const id = req.params.id;
        const updatedEntry = req.body;
        delete updatedEntry._id;
        await db.collection('dueEntries').updateOne({ id: id }, { $set: updatedEntry });
        res.json(updatedEntry);
    });

    app.delete('/api/due-entries/:id', async (req, res) => {
        const id = req.params.id;
        await db.collection('dueEntries').deleteOne({ id: id });
        res.json({ message: 'Entry deleted' });
    });

    // API for incomingEntries
    app.get('/api/incoming-entries', async (req, res) => {
        const entries = await db.collection('incomingEntries').find({}).toArray();
        res.json(entries);
    });

    app.post('/api/incoming-entries', async (req, res) => {
        const newEntry = req.body;
        await db.collection('incomingEntries').insertOne(newEntry);
        res.json(newEntry);
    });

    app.put('/api/incoming-entries/:id', async (req, res) => {
        const id = req.params.id;
        const updatedEntry = req.body;
        delete updatedEntry._id;
        await db.collection('incomingEntries').updateOne({ id: id }, { $set: updatedEntry });
        res.json(updatedEntry);
    });

    app.delete('/api/incoming-entries/:id', async (req, res) => {
        const id = req.params.id;
        await db.collection('incomingEntries').deleteOne({ id: id });
        res.json({ message: 'Entry deleted' });
    });

    // API for paidEntries
    app.get('/api/paid-entries', async (req, res) => {
        const entries = await db.collection('paidEntries').find({}).toArray();
        res.json(entries);
    });

    app.post('/api/paid-entries', async (req, res) => {
        const newEntry = req.body;
        await db.collection('paidEntries').insertOne(newEntry);
        res.json(newEntry);
    });

    app.delete('/api/paid-entries/:id', async (req, res) => {
        const id = req.params.id;
        await db.collection('paidEntries').deleteOne({ id: id });
        res.json({ message: 'Entry deleted' });
    });

    // API for loginUsers
    app.get('/api/login-users', async (req, res) => {
        const users = await db.collection('loginUsers').find({}).toArray();
        res.json(users);
    });

    app.post('/api/login-users', async (req, res) => {
        const newUser = req.body;
        await db.collection('loginUsers').insertOne(newUser);
        res.json(newUser);
    });

    app.delete('/api/login-users/:username', async (req, res) => {
        const username = req.params.username;
        await db.collection('loginUsers').deleteOne({ username: username });
        res.json({ message: 'User deleted' });
    });

    // API for dropdownNames
    app.get('/api/dropdown-names', async (req, res) => {
        const names = await db.collection('dropdownNames').find({}).toArray();
        res.json(names.map(n => n.name));
    });

    app.post('/api/dropdown-names', async (req, res) => {
        const newName = req.body;
        await db.collection('dropdownNames').insertOne(newName);
        res.json(newName);
    });

    app.post('/api/login', async (req, res) => {
        console.log('Login request received:', req.body);
        const { username, password } = req.body;
        const user = await db.collection('loginUsers').findOne({ username, password });
        if (user) {
            res.json({ success: true, user });
        } else {
            res.json({ success: false });
        }
    });

    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
}

startServer();
