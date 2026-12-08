# Homologação de fornecedores críticos

Sistema de homologação e qualificação de fornecedores em um único arquivo HTML, sem servidor.

## Funcionalidades
- Cadastro de fornecedores com validação de CNPJ
- Controle de documentos por nível de criticidade, com vencimentos e anexos
- Avaliação ponderada por critérios e sugestão automática de status
- Parecer, histórico e ficha imprimível
- Portal do fornecedor (arquivo HTML) para envio de documentos e importação do retorno
- Cadastros configuráveis: categorias, criticidade, documentos e critérios
- Backup/importação em JSON e exportação CSV
- Tema claro/escuro

## Dados na nuvem (Firebase)
- Projeto Firebase **partner-homologacao-forn** (conta Google de Eugenio Moraes Guilherme) (Firestore em São Paulo + Authentication por e-mail e senha).
- Fornecedores, cadastros, configurações, usuários e matriz de acessos ficam no Firestore e são sincronizados em tempo real entre todos os usuários e dispositivos (funciona offline e envia quando a conexão volta).
- Os arquivos dos documentos ficam no Google Drive da empresa, pelo script do portal (`apps-script/Codigo.gs`).
- As regras de segurança (`firestore.rules`) aplicam a matriz de acessos no servidor.
- No primeiro acesso, o sistema pede a criação do Administrador e envia para a nuvem os dados que estavam no navegador.

## Usuários e matriz de acessos
- **Administrador**: acesso a tudo; cadastra administradores, masters e usuários; define na Matriz de acessos o que Master e Usuário podem fazer.
- **Master**: o que o administrador liberar; com "Gerenciar usuários", cadastra usuários do nível Usuário e define os acessos deles.
- **Usuário**: o que estiver liberado na matriz.
- Login por e-mail e senha; "Esqueci minha senha" e "Redefinir senha" enviam link por e-mail. Desativar ou excluir bloqueia o acesso na hora. O histórico da ficha registra quem fez cada alteração.

## Portal do fornecedor online
Ao solicitar documentos, o fornecedor recebe um **link** (por e-mail ou WhatsApp), anexa os arquivos pelo navegador e eles chegam sozinhos na ficha do fornecedor, marcados como *recebidos, a conferir*. Os arquivos ficam no Google Drive de quem configurou.

Configuração única em **Configurações › Portal do fornecedor online › Configurar portal online**: o sistema gera o código de `apps-script/Codigo.gs` com a chave de acesso. Esse código é colado em um projeto do Google Apps Script e publicado como Aplicativo da Web. Sem essa configuração, o sistema continua usando o portal em arquivo anexo.

## Instalar como app
O botão **Instalar app** aparece na barra superior quando o navegador permite a instalação e some depois que o app é instalado (ou quando ele já está aberto como app).

- **Windows e Linux (Chrome ou Edge) e Android:** clique em *Instalar app* e confirme.
- **iPhone e iPad:** o botão mostra o passo a passo (Compartilhar › Adicionar à Tela de Início). Depois, toque em *Já instalei* para ocultá-lo.
- **Mac (Safari 17+):** Arquivo › Adicionar ao Dock.

Os dados e as logomarcas ficam no IndexedDB do app, e não no localStorage, que é dividido com os outros apps do domínio. O app tem escopo, identificador e cache próprios (`homologacao-fornecedores-*`), então não interfere nos outros apps publicados em `eguilherme88-wq.github.io`. No iPhone e no iPad, o app instalado guarda os dados separados do Safari: use Backup e Importar backup para transferir.

## Como usar
Abra `index.html` em qualquer navegador ou publique via GitHub Pages
(Settings › Pages › Branch `main` / root).

Os dados ficam salvos apenas no navegador (localStorage e IndexedDB). Faça backup com frequência em Configurações › Dados.

© Partner Sistemas Modulares. Todos os direitos reservados.
