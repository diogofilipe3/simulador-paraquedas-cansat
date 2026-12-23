# Simulador do paraquedas CanSat

Página web que calcula a descida de um CanSat com paraquedas semi-elipsoidal e gera o molde dos painéis à escala real. Foi feita pela equipa Lettuse Fly.

![Simulador durante a descida](docs/imagens/descida.png)

## O que faz

- Calcula a velocidade de chegada, o tempo de queda e a energia do choque.
- Calcula o coeficiente de arrasto a partir da forma do paraquedas, com o furo e a excentricidade incluídos.
- Compara a velocidade e o tempo com os limites do regulamento CanSat.
- Calcula o comprimento da corda e a força em cada fio.
- Mostra a queda em 3D, com a aterragem.
- Gera o molde de um painel, com margem de costura, em PDF (A4) ou SVG.

## Como usar

Descarrega o repositório (**Code > Download ZIP**), extrai-o e abre o `index.html` num browser. Não é preciso instalar nada. A internet só serve para carregar o tipo de letra.

1. Muda os valores do lado esquerdo.
2. Carrega em **Lançar**.
3. Quando a lata aterrar, carrega em **Gerar painéis** e guarda o molde.
4. Imprime a 100% e confirma com uma régua que a barra mede 100 mm antes de cortar o tecido.

![Molde de um painel](docs/imagens/molde.png)

## Valores iniciais

| Campo | Valor |
|---|---|
| Diâmetro | 280 mm |
| Furo no topo | 28 mm |
| Excentricidade (altura ÷ raio) | 0,7 |
| Painéis | 8 |
| Margem de costura | 10 mm |
| Massa total | 350 g |
| Altura da queda | 1000 m |
| Corda ÷ diâmetro | 1,5 |

Com estes valores, a lata chega ao chão a cerca de 8,4 m/s, ao fim de 117 s.

## Limites

Os resultados são estimativas para ar calmo, com o paraquedas já aberto no início da queda. Não substituem um teste de queda. As contas e as suposições estão em [docs/contas.md](docs/contas.md).

## Ficheiros

| Ficheiro | Conteúdo |
|---|---|
| `index.html`, `css/estilo.css` | Página e aspeto |
| `js/fisica.js` | Coeficiente de arrasto e queda |
| `js/gomo.js` | Forma do painel |
| `js/molde.js` | Molde em PDF e SVG |
| `js/cena.js` | Animação 3D da descida |
| `js/app.js` | Campos, resultados e botões |
| `testes/` | Testes das contas |

Para correr os testes, com o Node.js 20 ou mais recente:

```
node --test testes/*.test.js
```

## Fontes e licença

As fontes, os autores e o que foi usado de cada uma estão em [CREDITOS.md](CREDITOS.md).

O código tem licença [GPL-3.0-or-later](LICENSE). Podes usá-lo, alterá-lo e partilhá-lo, desde que mantenhas os créditos e a mesma licença.
