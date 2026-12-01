import express from 'express';
import mysql from 'mysql2/promise';
import 'dotenv/config';

const app = express();

// Setting up database connection pool 
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    connectionLimit: 10,
    waitForConnections: true
});


// Set EJS as the template engine
app.set('view engine', 'ejs');

// Serve CSS, JavaScript, and images
app.use(express.static('public'));

// Allow Express to read submitted form data
app.use(express.urlencoded({ extended: true }));


// Homepage
app.get('/', async (req, res) => {
    let sql = `SELECT authorId, firstName, lastName
               FROM q_authors
               ORDER BY lastName`;

    const [rows] = await pool.query(sql);

    let categorySql = `SELECT DISTINCT category 
                       FROM q_quotes 
                       ORDER BY category`;

    const [categories] = await pool.query(categorySql);

    res.render('index', {
        "authors": rows, 
        "categories": categories
    });
});


// Testing MySQL connection
app.get('/dbTest', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM q_authors');

        res.json(rows);
    } catch (err) {
        console.error('Database error:', err.message);
        res.status(500).send('Database connection error');
    }
});

// Search quotes by keyword
app.get('/searchByKeyword', async (req, res) => {
    let userKeyword = req.query.keyword;

    let sql = `
        SELECT q.quote, q.authorId, a.firstName, a.lastName
        FROM q_quotes AS q
        JOIN q_authors AS a
        ON q.authorId = a.authorId
        WHERE q.quote LIKE ?
    `;

    let sqlParams = [`%${userKeyword}%`];

    const [rows] = await pool.query(sql, sqlParams);
    res.render("results", { "quotes": rows });
});


// Search quotes by author
app.get('/searchByAuthor', async (req, res) => {
    let userAuthorId = req.query.authorId;

    let sql = `SELECT authorId, firstName, lastName, quote
               FROM q_quotes
               NATURAL JOIN q_authors
               WHERE authorId = ?`;

    let sqlParams = [userAuthorId];
    
    const [rows] = await pool.query(sql, sqlParams);

    res.render('results', { "quotes": rows });
});

// Search quotes by category
app.get('/searchByCategory', async (req, res) => {
    let userCategory = req.query.category;

    let sql = `SELECT quote, authorId, firstName, lastName
               FROM q_quotes
               NATURAL JOIN q_authors
               WHERE category = ?`;

    let sqlParams = [userCategory];

    const [rows] = await pool.query(sql, sqlParams);

    res.render('results', { "quotes": rows});

});


// Search quotes by likes
// Search quotes by likes range
app.get('/searchByLikes', async (req, res) => {
    let minLikes = Number(req.query.minLikes);
    let maxLikes = Number(req.query.maxLikes);

    if (!Number.isFinite(minLikes) || !Number.isFinite(maxLikes) ||
        minLikes < 0 || maxLikes < minLikes ||
        req.query.minLikes === '' || req.query.maxLikes === '') {
        return res.status(400).send('Invalid likes range');
    }

    let sql = `SELECT quote, authorId, firstName, lastName
               FROM q_quotes
               NATURAL JOIN q_authors
               WHERE likes BETWEEN ? AND ?`;

    let sqlParams = [minLikes, maxLikes];

    const [rows] = await pool.query(sql, sqlParams);

    res.render('results', { "quotes": rows });
});


// API for author information retrieval 
app.get('/api/author/:id', async (req, res) => {
    let authorId = req.params.id;
    let sql = `SELECT *
                FROM q_authors
                WHERE authorId = ?`;
    let [rows] = await pool.query(sql, [authorId]);
    res.send(rows)
});

// Start the server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Express server running on port ${PORT}`);
});
