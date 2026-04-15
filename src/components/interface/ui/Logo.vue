<template>
    <div class="logo">
        <!-- <img src="/umm-logo.svg" alt=""> -->
        <!-- <img src="/src/assets/boat_v1.svg" alt=""> -->
        <!-- <img src="/logo.svg" alt=""> -->
        <img class="filled-logo" src="/logo_filled.svg" alt="">
    </div>
</template>

<style scoped>

.filled-logo{
    width:28px;
    align-self:center;
    justify-self:center;
}

img{
    width:3em;
    /* position:absolute; */
    top:0px;
    align-self:center;

    /* margin-left:10px; */
}
.logo{
    /* margin-left:10px; */
    margin-left:5px;
    width:3em;
    display:flex;
    justify-content:center;
    align-items:center;
}

.logo2{
    width:16px;
    height:16px;
    outline:solid 5px var(--color-text);
    border-radius:5px;
    margin:0px auto;
}

</style>