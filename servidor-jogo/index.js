const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

// Na máquina local, as variáveis vêm do arquivo .env (modelo em .env.example).
// No servidor publicado, vêm do painel da hospedagem e o arquivo não existe.
const arquivoEnv = path.join(__dirname, '.env');
if (fs.existsSync(arquivoEnv)) {
    process.loadEnvFile(arquivoEnv);
}

if (!process.env.DATABASE_URL) {
    console.error('Falta a variável DATABASE_URL. Copie .env.example para .env e preencha os valores.');
    process.exit(1);
}

const app = express();
const port = process.env.PORT || 3000;

const corsOptions = {
    origin: 'https://memory-game-puce-mu.vercel.app',
    optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // O PostgreSQL local costuma vir sem SSL. Nesse caso, use DB_SSL=false no .env.
    ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false }
});

app.post('/pontuar', async (req, res) => {
    const { jogador, pontos, modo_jogo, dificuldade_jogo, pontos_maquina, tempo_final } = req.body;

    if (!jogador || pontos === undefined || !modo_jogo || !dificuldade_jogo || pontos_maquina === undefined || tempo_final === undefined) {
        return res.status(400).json({ error: 'Dados incompletos para salvar a pontuação.' });
    }

    try {
        const query = `
            INSERT INTO pontuacoes (jogador, pontos, modo_jogo, dificuldade_jogo, pontos_maquina, tempo_final)
            VALUES ($1, $2, $3, $4, $5, $6)

                RETURNING *;
`;

        const values = [jogador, pontos, modo_jogo, dificuldade_jogo, pontos_maquina, tempo_final];
        const result = await pool.query(query, values);

        res.status(201).json({ message: 'Pontuação salva com sucesso!', data: result.rows[0] });
    } catch (err) {
        console.error('Erro ao salvar pontuação:', err);
        res.status(500).json({ error: err.message });
    }

});

app.get('/ranking', async (req, res) => {

    try {
        const result = await pool.query(
            `SELECT jogador, pontos, modo_jogo, dificuldade_jogo, pontos_maquina, tempo_final, data
             FROM pontuacoes
             ORDER BY pontos DESC, data ASC

                 LIMIT 10;`

        );

        res.json(result.rows);

    } catch (err) {
        console.error('Erro ao obter ranking:', err);
        res.status(500).json({ error: err.message });
    }

});

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);

});