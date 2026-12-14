FROM python:3.14-slim
WORKDIR /app
COPY app.py ./
RUN useradd --create-home app
USER app
CMD ["python3", "app.py"]
