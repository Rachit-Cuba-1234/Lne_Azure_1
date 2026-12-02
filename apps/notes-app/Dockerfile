FROM python:3.8-slim
WORKDIR /app
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt
COPY . .
# App is served under the ingress path /to-do
ENV SCRIPT_NAME=/to-do
EXPOSE 5000
CMD ["gunicorn", "-b", "0.0.0.0:5000", "-w", "1", "wsgi:app"]
