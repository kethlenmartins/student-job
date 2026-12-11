const definitions = {
  dev: [
    ['Desenvolvedor Front-End','Constrói interfaces web e integra os fluxos que as pessoas usam no navegador.','Front-end Developer','Pessoa Desenvolvedora Frontend','JavaScript','HTML/CSS','React','Comunicação','Trabalho em equipe'],
    ['Desenvolvedor Back-End','Implementa serviços, integrações e regras de negócio.','Backend Engineer','Dev Back-end','SQL','APIs','Docker','Organização','Trabalho em equipe'],
    ['Desenvolvedor Full-Stack','Atua na interface e na implementação dos serviços que a atendem.','Full Stack Engineer','Dev Fullstack','JavaScript','SQL','Git','Comunicação','Organização'],
  ],
  infra: [
    ['Analista de Suporte','Atende incidentes e orienta usuários de sistemas e redes.','IT Support Analyst','Analista de Help Desk','Windows','Redes','Office 365','Comunicação','Resolução de problemas'],
    ['Analista de Infraestrutura','Monitora e mantém ambientes de infraestrutura.','Infrastructure Analyst','Analista Infra','Linux','Redes','Terraform','Organização','Resolução de problemas'],
  ],
  dados: [
    ['Analista de BI','Organiza métricas e constrói relatórios para apoiar decisões.','Business Intelligence Analyst','Analista Business Intelligence','SQL','Power BI','Python','Pensamento analítico','Comunicação'],
    ['Engenheiro de Inteligência Artificial','Integra modelos e avalia seu desempenho em aplicações.','AI Engineer','Engenheiro de IA','Python','Machine Learning','MLOps','Pensamento analítico','Trabalho em equipe'],
  ],
  projetos: [
    ['Gerente de Projetos','Coordena escopo, prazos e comunicação das entregas.','Project Manager','PM de Tecnologia','Jira','Kanban','OKRs','Organização','Comunicação'],
    ['Scrum Master','Facilita práticas ágeis e a identificação de impedimentos.','Agile Facilitator','Facilitador Scrum','Jira','Scrum','Kanban','Liderança','Comunicação'],
  ],
  testes: [
    ['Analista de Testes','Planeja e executa testes para identificar defeitos em aplicações.','QA Analyst','Analista QA','Cypress','Postman','Selenium','Organização','Criatividade'],
    ['Engenheiro de Qualidade','Implementa automação e práticas de qualidade ao longo da entrega.','Quality Engineer','QA Engineer','Cypress','CI/CD','Git','Trabalho em equipe','Comunicação'],
  ],
  seg: [
    ['Analista de DevSecOps','Integra controles de segurança à entrega e operação de software.','DevSecOps Analyst','Especialista DevSecOps','Linux','OWASP','AWS','Organização','Trabalho em equipe'],
    ['Analista de Segurança','Investiga riscos, monitora alertas e apoia a resposta a incidentes.','Security Analyst','Analista Cyber','Linux','SIEM','Redes','Pensamento analítico','Comunicação'],
  ],
  auto: [
    ['Desenvolvedor RPA','Implementa e mantém rotinas de automação para processos repetitivos.','RPA Developer','Dev RPA','Python','Selenium','RPA','Organização','Criatividade'],
    ['Analista de Sistemas','Mapeia requisitos e integra sistemas para apoiar operações.','Systems Analyst','Analista de Integração','Python','API','Git','Comunicação','Organização'],
  ],
};
export const titulos = Object.fromEntries(Object.entries(definitions).map(([area, rows]) => [area,
  rows.map(([nome, descricao, primeiro, segundo, h1, h2, h3, s1, s2], index) => ({
    id: String(index + 1), nome, descricao, variantes: [primeiro, segundo],
    senioridade: [[42, 44, 14], [18, 49, 33], [30, 45, 25]][index],
    hard: [h1, h2, h3], soft: [s1, s2], ingles: index !== 2, ia: index === 1,
  })),
]));
export const amostraSalarial = [
  {nivel:'Júnior', valores:[4.7, 5.4, 5.8, 6.4, 6.7, 7.2, 8.1, 9.1]},
  {nivel:'Pleno', valores:[7.6, 8.8, 9.1, 10.6, 11.2, 12, 13.4, 14]},
  {nivel:'Sênior', valores:[10.4, 12, 12.8, 14.5, 15.8, 16.6, 18.2, 19.6]},
];
