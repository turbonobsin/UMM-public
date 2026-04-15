import { useGlobalStore } from "@/stores/global";

type Args = {
    onStart?:(e:MouseEvent)=>void;
    onMove?:(e:MouseEvent,dx:number,dy:number,dirX:number,dirY:number)=>void;
    onEnd?:(e:MouseEvent)=>void;
};

export function useDrag({ onStart, onMove, onEnd }:Args) {
    function handleMouseDown(e:MouseEvent) {
        e.preventDefault();
        e.stopPropagation();
        let startX = e.clientX;
        let startY = e.clientY;
        let lastDx = 0;
        let lastDy = 0;

        onStart?.(e);

        function handleMouseMove(ev:MouseEvent) {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            let dirX = dx == lastDx ? 0 : dx > lastDx ? 1 : -1;
            let dirY = dy == lastDy ? 0 : dy > lastDy ? 1 : -1;
            let thres = 0.1;
            if(Math.abs(dx-lastDx) > thres) lastDx = dx;
            if(Math.abs(dy-lastDy) > thres) lastDy = dy;
            onMove?.(ev, dx, dy, dirX, dirY);
        }

        function handleMouseUp(ev:MouseEvent) {
            onEnd?.(ev);
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        }

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);

        return {
            reset:()=>{
                const gs = useGlobalStore();
                startX = gs.mx;
                startY = gs.my;
            }
        };
    }

    return { handleMouseDown };
}
