# Единая точка запуска LiteCode из корневой папки проекта.
COMPOSE ?= docker compose
DC = $(COMPOSE)

.DEFAULT_GOAL := help
.PHONY: help up stop down rebuild restart-backend restart-runner ps logs logs-db logs-backend logs-frontend logs-runner

help:
	@printf '%s\n' \
	  'make up                Собрать и запустить весь LiteCode' \
	  'make rebuild           Пересобрать и запустить LiteCode' \
	  'make restart-backend    Перезапустить Spring после изменений в Java' \
	  'make restart-runner     Пересобрать образы раннеров и перезапустить worker' \
	  'make stop              Остановить все сервисы' \
	  'make down              Удалить контейнеры, сохранив данные PostgreSQL' \
	  'make ps                Показать состояние сервисов' \
	  'make logs              Логи контейнеров Docker Compose' \
	  'make logs-db           Логи PostgreSQL' \
	  'make logs-backend      Логи Spring' \
	  'make logs-frontend     Логи Vite' \
	  'make logs-runner       Логи Node.js worker'

up: restart-runner
	$(DC) up -d --build --wait
	@printf '%s\n' 'LiteCode: http://localhost:5174'

rebuild: restart-runner
	$(DC) up -d --build --force-recreate --wait
	@printf '%s\n' 'LiteCode: http://localhost:5174'

restart-runner:
	docker build -t litecode-java-runner ./runner
	docker build -f ./runner/Dockerfile.python -t litecode-python-runner ./runner
	docker build -f ./runner/Dockerfile.javascript -t litecode-javascript-runner ./runner
	docker build -f ./runner/Dockerfile.typescript -t litecode-typescript-runner ./runner
	docker build -f ./runner/Dockerfile.cpp -t litecode-cpp-runner ./runner
	docker build -f ./runner/Dockerfile.go -t litecode-go-runner ./runner
	sh runner/manage.sh start

restart-backend:
	$(DC) restart backend

stop:
	$(DC) stop
	sh runner/manage.sh stop

# Не добавляем -v: тома PostgreSQL и Maven остаются на диске.
down:
	$(DC) down
	sh runner/manage.sh stop

ps:
	$(DC) ps
	sh runner/manage.sh status

logs:
	$(DC) logs --tail=100 -f

logs-db logs-backend logs-frontend: logs-%:
	$(DC) logs --tail=100 -f $*

logs-runner:
	sh runner/manage.sh logs
