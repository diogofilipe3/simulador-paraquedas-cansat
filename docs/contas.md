# Contas do simulador

## Forma

O paraquedas é meia elipsoide com raio `r` e altura `e × r`, em que `e` é a excentricidade, como no ChuteMaker.

A razão entre a área de tecido e a área da boca, sem furo, é:

```
k = 1 + e² / x × atanh(x),   com x = √(1 − e²)
```

Dá 1 para um disco plano e 2 para um hemisfério. Com `e = 0,7`, dá 1,61.

## Coeficiente de arrasto

O coeficiente refere-se à área de tecido e depende de `k`:

| Forma | k | Coeficiente | Fonte |
|---|---|---|---|
| Plano | 1 | 0,775 (0,75 a 0,80) | ESA |
| Semi-hemisfério | 4/3 | 0,887 | Plano + 14,5% (Knacke) |
| Hemisfério | 2 | 0,695 (0,62 a 0,77) | ESA |

Entre estas formas, o valor é interpolado em linha reta. Esta interpolação é uma suposição do projeto. O guia da ESA não diz a que área se referem os valores; aqui aplicam-se à área de tecido, que é o habitual em paraquedas.

Com `e = 0,7`, o coeficiente do tecido é 0,81, o que equivale a 1,30 sobre a área da boca.

## Velocidade

Ao nível do mar, com densidade do ar `ρ = 1,225 kg/m³` e massa `m`:

```
v = √( 2 m g / (ρ × c × k × π r² × (1 − (furo ÷ diâmetro)²)) )
```

O furo conta como área que deixa de travar.

## Queda

A lata parte do repouso, com o paraquedas já aberto. A densidade do ar diminui com a altura, segundo a atmosfera padrão. A queda é calculada em passos curtos, cada um com a solução exata para densidade constante.

## Painel

Num ponto da elipse com ângulo `t`:

- meia largura: `π × r × cos(t) ÷ n`, com `n` painéis;
- comprimento: arco da elipse desde a boca até esse ponto.

O painel acaba no furo. A margem de costura é somada a toda a volta.

## Corda

- Cada fio mede `fator × diâmetro`, da boca ao ponto de união. O artigo da NIRA recomenda pelo menos 1,5. O limite de 2 usado no aviso é uma escolha do projeto.
- As medidas não contam com os nós.
- A força em cada fio divide por igual os 500 N que o regulamento CanSat pede à ligação, contando com o ângulo do fio.

## O que fica de fora

- Vento, oscilação e abertura do paraquedas.
- Porosidade do tecido e arrasto da própria lata.
- A altitude do terreno: o chão está ao nível do mar.

A animação da aterragem é só ilustrativa.
