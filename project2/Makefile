.PHONY: help dev stop clean init logs

help:
	@echo "Project2 - PDF Extraction System"
	@echo "================================="
	@echo ""
	@echo "Available commands:"
	@echo "  make dev     - Start development environment"
	@echo "  make stop    - Stop all services"
	@echo "  make clean   - Clean up environment and volumes"
	@echo "  make init    - Initialize database"
	@echo "  make logs    - View logs from all services"
	@echo ""

dev:
	@bash scripts/run_dev.sh

stop:
	@bash scripts/stop_dev.sh

clean:
	@bash scripts/clean.sh

init:
	@python3 scripts/init_db.py

logs:
	@docker-compose logs -f

