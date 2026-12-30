FROM nginx:alpine
RUN sed -i "/^server {/a\    absolute_redirect off;" /etc/nginx/conf.d/default.conf
RUN rm -rf /usr/share/nginx/html/*
COPY . /usr/share/nginx/html/
