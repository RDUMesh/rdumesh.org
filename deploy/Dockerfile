FROM nginx:alpine
RUN sed -i "/^server {/a\    absolute_redirect off;" /etc/nginx/conf.d/default.conf
# Discord and other clients may still have the Ghost homepage metadata.
RUN sed -i '/^server {/a\    location = /content/images/size/w1200/2026/05/image-1.jpeg { rewrite ^ /rdumesh-card.png last; }' /etc/nginx/conf.d/default.conf
RUN rm -rf /usr/share/nginx/html/*
COPY . /usr/share/nginx/html/

# The experimental alias has no file extension. Only serve it when generated.
RUN sed -i '/^server {/a\    location = /.well-known/webmcp { root /usr/share/nginx/html; default_type application/json; add_header Cache-Control "no-cache";  }' /etc/nginx/conf.d/default.conf
RUN sed -i '/^server {/a\    location ~ ^/(agents/|llms\\.txt$) { root /usr/share/nginx/html; index index.html; add_header Cache-Control "no-cache"; }' /etc/nginx/conf.d/default.conf
