import { useEffect, useRef, useState } from "react";

function UseRefDemo() {
    const [value,setValue]=useState("");
    const count=useRef(0);

    const inputEle=useRef()

    useEffect(()=>{
        count.current=count.current+1
    })

    const focusIn=()=>{
        inputEle.current.focus()
    }

    return (    
        <>
            <p>Type in input field:</p>
            <input type="text" value={value} onChange={(e)=>setValue(e.target.value)}/>
            <h6>current count:{count.current}</h6>
            <input type="text" name="" id="" ref={inputEle}/>
            <button>focus</button>
        </>
      );
}

export default UseRefDemo;