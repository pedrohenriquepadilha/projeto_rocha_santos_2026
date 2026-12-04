# Reúne

Plataforma web para pequenas e médias empresas organizarem **clientes, orçamentos, financeiro, funcionários, documentos, planilhas e agenda** em um só lugar. Funciona no computador, no tablet e no celular.

> Projeto de portfólio, feito com HTML, CSS e JavaScript puro (sem back-end). Os dados ficam guardados no navegador, e por isso **não substitui um sistema com banco de dados**.

## O que ele faz

- **Criação de projeto em 4 passos:** dados legais da empresa (CNPJ ou CPF com validação dos dígitos), objetivo, módulos (com sugestão por ramo) e acesso.
- **Acesso por perfil:** Dono, RH e Gerente, cada um com senha. Toda entrada fica registrada no menu **Frequência**.
- **Painel** com gráficos interativos (receitas e despesas, orçamentos por situação, agenda) e avisos de vencimentos.
- **Clientes:** cadastro, histórico de orçamentos e atalho para WhatsApp.
- **Orçamentos:** vários itens (mão de obra, material, equipamento), desconto, validade, prazos, pagamento, garantia e PDF com os dados da empresa.
- **Financeiro:** contas a pagar e a receber, parcelamento (juros simples ou compostos, a partir de uma parcela), multa e juros de mora.
- **Ordens de serviço** geradas a partir de orçamentos aprovados, com prazo, prioridade, andamento e impressão.
- **Funcionários e RH** (com ponto e espelho do mês), **Documentos** (com avisos de vencimento) e **Agenda** com calendário.
- **Planilhas interativas:** tipos de coluna, ordenação, filtro, cálculos no rodapé, importação e exportação de CSV e gráfico rápido.
- **Organização por mês ou dia** em todas as listas, modo escuro, exportação em Excel e CSV, e **backup em JSON com restauração** (as senhas não vão no arquivo).

## Como rodar

1. Baixe a pasta do projeto.
2. Abra no VS Code e use a extensão **Live Server** (clique direito em `index.html`, "Open with Live Server").
3. Na página inicial, clique em **Carregar demonstração** para explorar com dados fictícios.
   - Senha do Dono e RH: `demo123`
   - Senha do Gerente: `gerente123`

É necessário abrir por `localhost` ou `127.0.0.1`, porque as senhas usam a API de criptografia do navegador.

## Estrutura

```
index.html            página inicial
criar-projeto.html    criação de projeto
painel.html           painel e módulos
css/                  style.css, criar-projeto.css, painel.css
js/                   script.js (tema), projetos.js, criar-projeto.js, painel.js
```

## Tecnologias

HTML5, CSS3 (variáveis, modo escuro), JavaScript, [Bootstrap 5](https://getbootstrap.com) e [Chart.js](https://www.chartjs.org), carregados por CDN.

## Limitações conhecidas

- **Sem banco de dados:** os dados e as senhas (guardadas com PBKDF2 e sal, com bloqueio após tentativas erradas e saída automática por inatividade) ficam só no navegador de quem usa. Quem tem acesso ao navegador consegue ler ou alterar os dados.
- Não há login real, compartilhamento entre aparelhos nem envio de arquivos.
- O **ponto** é um controle interno de horas e **não substitui** um sistema de registro que atenda à Portaria MTP 671/2021.
- Os campos de orçamento seguem o que costuma ser exigido em serviços, mas **não são aconselhamento jurídico**.
- Use apenas **dados fictícios** em demonstrações (LGPD).

## Próximos passos

Banco de dados e autenticação de verdade, upload de documentos, ponto dos funcionários, ordem de serviço, exportação para Excel, e uma fase pública com planos e preços.