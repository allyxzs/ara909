.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara909 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara909 demo

grafico:
	./bin/ara909 grafico > assets/grafico.svg

serve:
	./bin/ara909 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara909 grafico > /tmp/ara909-grafico-check.svg
	diff assets/grafico.svg /tmp/ara909-grafico-check.svg
	./bin/ara909 demo > /dev/null

clean:
	rm -rf node_modules dist
