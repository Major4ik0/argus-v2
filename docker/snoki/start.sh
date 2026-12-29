#!/bin/sh
set -eu
test -s /source/hlds.exe
test -s /source/cstrike/maps/zm_dust2_final.bsp
test -s /source/cstrike/addons/yapb/bin/yapb.dll
test -s /source/cstrike/addons/amxmodx/plugins/snoki_ai.amxx
mkdir -p "$HOME/server"
cp -R /source/. "$HOME/server/"
cd "$HOME/server"
chmod -R u+rwX .
ln -sfn /roles cstrike/argus_roles
ip=$(python3 -c 'import socket; print(socket.gethostbyname(socket.gethostname()))')
exec xvfb-run -a wine hlds.exe -game cstrike -console -insecure -nomaster -condebug +localinfo mm_pluginsfile addons/metamod/local.ini +ip "$ip" +port 27017 +sv_lan 1 +maxplayers 16 +map zm_dust2_final +servercfgfile local_bots.cfg
