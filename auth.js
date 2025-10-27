// Authentication System
class AuthSystem {
    constructor() {
        this.db = null;
        this.initDatabase();
    }

    async initDatabase() {
        try {
            const SQL = await initSqlJs({
                locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
            });
            
            // Load existing database or create new one
            const savedDb = localStorage.getItem('wbs_database');
            if (savedDb) {
                const uint8Array = new Uint8Array(JSON.parse(savedDb));
                this.db = new SQL.Database(uint8Array);
            } else {
                this.db = new SQL.Database();
            }
            
            this.createUserTable();
            this.setupEventListeners();
        } catch (error) {
            console.error('Database initialization error:', error);
            this.showError('Failed to initialize database. Please refresh the page.');
        }
    }

    createUserTable() {
        // Create users table if it doesn't exist
        this.db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('General', 'Admin')),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_login DATETIME
            )
        `);

        // Create default admin account if no users exist
        const stmt = this.db.prepare('SELECT COUNT(*) as count FROM users');
        stmt.step();
        const result = stmt.getAsObject();
        stmt.free();

        if (result.count === 0) {
            // Create default admin account
            this.db.run(
                'INSERT INTO users (full_name, email, username, password, role) VALUES (?, ?, ?, ?, ?)',
                ['Administrator', 'admin@brac.com', 'admin', this.hashPassword('admin123'), 'Admin']
            );
            console.log('Default admin account created: username=admin, password=admin123');
        }

        this.saveDatabase();
    }

    saveDatabase() {
        const data = this.db.export();
        const buffer = Array.from(data);
        localStorage.setItem('wbs_database', JSON.stringify(buffer));
    }

    setupEventListeners() {
        // Login Form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Registration Form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegistration();
        });
    }

    handleLogin() {
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;

        if (!username || !password) {
            this.showError('Please enter both username and password.');
            return;
        }

        // Check credentials
        const hashedPassword = this.hashPassword(password);
        const stmt = this.db.prepare(
            'SELECT * FROM users WHERE username = ? AND password = ?',
            [username, hashedPassword]
        );

        if (stmt.step()) {
            const user = stmt.getAsObject();
            stmt.free();

            // Update last login
            this.db.run(
                'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
                [user.id]
            );
            this.saveDatabase();

            // Store user session
            sessionStorage.setItem('currentUser', JSON.stringify({
                id: user.id,
                username: user.username,
                fullName: user.full_name,
                email: user.email,
                role: user.role
            }));

            this.showSuccess('Login successful! Redirecting...');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            stmt.free();
            this.showError('Invalid username or password.');
        }
    }

    handleRegistration() {
        const fullName = document.getElementById('regFullName').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const username = document.getElementById('regUsername').value.trim();
        const password = document.getElementById('regPassword').value;
        const confirmPassword = document.getElementById('regConfirmPassword').value;
        const role = document.getElementById('regRole').value;

        // Validation
        if (!fullName || !email || !username || !password || !confirmPassword || !role) {
            this.showError('Please fill in all fields.');
            return;
        }

        if (password.length < 6) {
            this.showError('Password must be at least 6 characters long.');
            return;
        }

        if (password !== confirmPassword) {
            this.showError('Passwords do not match.');
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showError('Please enter a valid email address.');
            return;
        }

        // Check if username or email already exists
        let stmt = this.db.prepare('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);
        if (stmt.step()) {
            stmt.free();
            this.showError('Username or email already exists.');
            return;
        }
        stmt.free();

        // Create new user
        try {
            const hashedPassword = this.hashPassword(password);
            this.db.run(
                'INSERT INTO users (full_name, email, username, password, role) VALUES (?, ?, ?, ?, ?)',
                [fullName, email, username, hashedPassword, role]
            );
            this.saveDatabase();

            this.showSuccess('Registration successful! You can now login.');
            
            // Clear form and switch to login
            document.getElementById('registerForm').reset();
            setTimeout(() => {
                showLogin();
            }, 2000);
        } catch (error) {
            this.showError('Registration failed. Please try again.');
            console.error(error);
        }
    }

    hashPassword(password) {
        // Simple hash function (in production, use bcrypt or similar)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    }

    showError(message) {
        const form = document.querySelector('.auth-form:not([style*="display: none"])');
        
        // Remove existing messages
        const existingMsg = form.querySelector('.error-message, .success-message');
        if (existingMsg) existingMsg.remove();

        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        
        form.insertBefore(errorDiv, form.firstChild);

        setTimeout(() => errorDiv.remove(), 5000);
    }

    showSuccess(message) {
        const form = document.querySelector('.auth-form:not([style*="display: none"])');
        
        // Remove existing messages
        const existingMsg = form.querySelector('.error-message, .success-message');
        if (existingMsg) existingMsg.remove();

        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.textContent = message;
        
        form.insertBefore(successDiv, form.firstChild);
    }
}

// Tab switching functions
function showLogin() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
    
    const tabs = document.querySelectorAll('.tab-btn');
    tabs[0].classList.add('active');
    tabs[1].classList.remove('active');
}

function showRegister() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    
    const tabs = document.querySelectorAll('.tab-btn');
    tabs[0].classList.remove('active');
    tabs[1].classList.add('active');
}

// Initialize auth system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AuthSystem();
});
