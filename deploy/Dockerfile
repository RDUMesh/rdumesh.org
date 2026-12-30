FROM nginx:alpine
RUN sed -i "/^server {/a\    absolute_redirect off;" /etc/nginx/conf.d/default.conf
# Discord and other clients may still have the Ghost homepage metadata.
RUN sed -i '/^server {/a\    location = /content/images/size/w1200/2026/05/image-1.jpeg { rewrite ^ /rdumesh-card.png last; }' /etc/nginx/conf.d/default.conf
RUN rm -rf /usr/share/nginx/html/*
COPY . /usr/share/nginx/html/
