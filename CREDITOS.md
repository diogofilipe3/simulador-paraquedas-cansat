# Créditos e direitos de autor

Os documentos citados pertencem aos seus autores e não estão copiados neste repositório: só há ligações para eles. O simulador usa valores e fórmulas que eles publicam, sempre com a fonte indicada. Nenhum dos autores está ligado a este projeto.

| Fonte | Autor | O que foi usado | Direitos |
|---|---|---|---|
| [The Leading Edge, maio/junho de 2000](https://www.nirarocketry.org/docs/LE/2000/LE2000MayJun.pdf), vol. 23, n.º 3, p. 5 e 6, "Rocket Math 4: Hemisphere Parachutes" | Norm Dziedzic, Northern Illinois Rocketry Association (NIRA) | Geometria do hemisfério e do semi-hemisfério; corda de pelo menos 1,5 vezes o diâmetro | Do autor e da NIRA |
| [Design your parachute, T10](https://cansat.esa.int/wp-content/uploads/2023/09/T10_Parachute_Design_EN.pdf) | ESA Education Office, com a ESERO Irlanda | Coeficientes de arrasto: plano 0,75 a 0,80; hemisférico 0,62 a 0,77 | © 2018 Agência Espacial Europeia |
| [ChuteMaker](https://github.com/rckTom/ChuteMaker) ([versão online](https://chutemaker.lfence.de/)) | Thomas Schmid | Definição de excentricidade e geometria dos painéis | © 2022 Thomas Schmid, GPL-3.0-or-later |
| [Parachute Recovery Systems Design Manual, capítulo 5](https://mediawiki.aerodecelerator.org/index.php/Parachute_Performance) | T. W. Knacke | Ganho de 14,5% do semi-hemisfério sobre o plano; efeito do comprimento da corda | Do autor e do editor |
| [Overpass](https://github.com/RedHatOfficial/Overpass) | Red Hat | Tipo de letra, carregado do Google Fonts | SIL Open Font License 1.1 |

## Porquê a licença GPL-3.0

O cálculo dos painéis em `js/gomo.js` foi escrito de raiz em JavaScript, mas segue a geometria do código do ChuteMaker, que é GPL-3.0-or-later. Usar a mesma licença respeita as condições dele, mesmo que este cálculo seja considerado uma obra derivada.
