
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import pool from '../db.ts';

const hashPasswords = async () => {
  try {
    console.log("Starting password migration...");
    
    // Récupérer tous les agents
    const [agents] = (await pool.query("SELECT * FROM agents")) as any[];
    
    if (agents.length === 0) {
        console.log("No agents found.");
        process.exit(0);
    }

    for (const agent of agents) {
        // Simple check to avoid double hashing if we run this multiple times
        // bcrypt hashes usually start with $2b$
        if (agent.password.startsWith('$2b$')) {
            console.log(`Skipping agent ${agent.name} (already hashed)`);
            continue;
        }

        const hashedPassword = await bcrypt.hash(agent.password, 10);
        await pool.query('UPDATE agents SET password = ? WHERE id = ?', [hashedPassword, agent.id]);
        console.log(`Updated password for agent ${agent.name}`);
    }

    console.log("All passwords processed.");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
};

hashPasswords();
