# Check the .env file to ensure PORT=3000 or PORT=4000 is set
# The vite config should target the same port

current_port=3000 # Update this to 4000 if you changed it

# To start backend:
cd server && npm run dev

# To start frontend:
cd client && npm run dev

# Both should communicate on the same port
