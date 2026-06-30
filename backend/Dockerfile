FROM python:3.12-slim

WORKDIR /app

# Install system dependencies if any (none currently)
# Copy requirements first to leverage Docker cache
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY . .

# Expose the port that Cloud Run expects (default 8080)
EXPOSE 8080

# Environment variable for port (Cloud Run sets PORT)
ENV PORT=8080

# Run the application with uvicorn
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
