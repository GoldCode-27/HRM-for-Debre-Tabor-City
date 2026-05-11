#!/bin/bash

echo "==================================="
echo "Debre Tabor HRM - Setup Checker"
echo "==================================="
echo ""

# Check Node.js
echo "✓ Checking Node.js..."
if command -v node &> /dev/null; then
    echo "  Node.js version: $(node --version)"
else
    echo "  ❌ Node.js not found!"
fi
echo ""

# Check npm
echo "✓ Checking npm..."
if command -v npm &> /dev/null; then
    echo "  npm version: $(npm --version)"
else
    echo "  ❌ npm not found!"
fi
echo ""

# Check MongoDB
echo "✓ Checking MongoDB..."
if command -v mongosh &> /dev/null; then
    echo "  MongoDB shell found"
elif command -v mongo &> /dev/null; then
    echo "  MongoDB shell found (legacy)"
else
    echo "  ⚠️  MongoDB shell not found (might still be running)"
fi
echo ""

# Check backend files
echo "✓ Checking backend files..."
if [ -f "backend/package.json" ]; then
    echo "  ✓ backend/package.json exists"
else
    echo "  ❌ backend/package.json missing"
fi

if [ -f "backend/index.js" ]; then
    echo "  ✓ backend/index.js exists"
else
    echo "  ❌ backend/index.js missing"
fi

if [ -f "backend/.env" ]; then
    echo "  ✓ backend/.env exists"
else
    echo "  ❌ backend/.env missing"
fi

if [ -d "backend/node_modules" ]; then
    echo "  ✓ backend/node_modules exists"
else
    echo "  ❌ backend/node_modules missing - run: cd backend && npm install"
fi
echo ""

# Check frontend files
echo "✓ Checking frontend files..."
if [ -f "frontend/package.json" ]; then
    echo "  ✓ frontend/package.json exists"
else
    echo "  ❌ frontend/package.json missing"
fi

if [ -f "frontend/src/main.jsx" ]; then
    echo "  ✓ frontend/src/main.jsx exists"
else
    echo "  ❌ frontend/src/main.jsx missing"
fi

if [ -f "frontend/src/App.jsx" ]; then
    echo "  ✓ frontend/src/App.jsx exists"
else
    echo "  ❌ frontend/src/App.jsx missing"
fi

if [ -f "frontend/src/index.css" ]; then
    echo "  ✓ frontend/src/index.css exists"
else
    echo "  ❌ frontend/src/index.css missing"
fi

if [ -d "frontend/node_modules" ]; then
    echo "  ✓ frontend/node_modules exists"
else
    echo "  ❌ frontend/node_modules missing - run: cd frontend && npm install"
fi
echo ""

# Check if ports are in use
echo "✓ Checking ports..."
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "  ✓ Port 3000 is in use (backend might be running)"
else
    echo "  ⚠️  Port 3000 is free (backend not running)"
fi

if lsof -Pi :5173 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "  ✓ Port 5173 is in use (frontend might be running)"
else
    echo "  ⚠️  Port 5173 is free (frontend not running)"
fi
echo ""

echo "==================================="
echo "Setup check complete!"
echo "==================================="
echo ""
echo "To start the application:"
echo "1. Terminal 1: cd backend && npm run dev"
echo "2. Terminal 2: cd frontend && npm run dev"
echo "3. Open: http://localhost:5173"
