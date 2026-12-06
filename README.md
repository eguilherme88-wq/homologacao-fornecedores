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

## Usuários e matriz de acessos
- No primeiro acesso, o sistema pede a criação do **Administrador**.
- **Administrador**: acesso a tudo; cadastra administradores, masters e usuários; define na Matriz de acessos o que Master e Usuário podem fazer.
- **Master**: o que o administrador liberar; se tiver a permissão "Gerenciar usuários", cadastra usuários do nível Usuário e define os acessos deles, sem ultrapassar as próprias permissões.
- **Usuário**: o que estiver liberado na matriz.
- Senhas guardadas com PBKDF2 (SHA-256). Sessão encerrada após 60 minutos sem uso. O histórico da ficha registra quem fez cada alteração.
- Os usuários ficam no navegador junto com os dados e vão no Backup. O controle é feito no próprio navegador: protege contra uso indevido no dia a dia, mas não substitui um servidor com autenticação.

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
