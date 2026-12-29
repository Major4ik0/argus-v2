#include <amxmodx>
public plugin_init(){
    register_plugin("ARGUS SNoKi roles","1.0","ARGUS")
}
public client_putinserver(id){
    if(!is_user_bot(id) && !is_user_hltv(id))set_task(1.0,"apply_role",id)
}
public client_disconnected(id){
    remove_task(id)
}
public apply_role(id){
    if(!is_user_connected(id) || is_user_bot(id))return
    new endpoint[40],path[100],role[12],len
    get_user_ip(id,endpoint,charsmax(endpoint),0)
    replace_all(endpoint,charsmax(endpoint),":","_")
    formatex(path,charsmax(path),"argus_roles/%s.txt",endpoint)
    if(!file_exists(path) || !read_file(path,0,role,charsmax(role),len))return
    trim(role)
    new flags=ADMIN_LEVEL_A|ADMIN_LEVEL_G
    if(equal(role,"admin"))flags|=ADMIN_LEVEL_B
    else if(!equal(role,"vip"))return
    set_user_flags(id,flags)
    log_amx("ARGUS role %s applied to slot %d",role,id)
}
