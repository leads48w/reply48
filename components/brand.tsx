import Image from "next/image";
import {APP_NAME} from "@/lib/config";
export function Brand(){return <span className="brand"><Image src="/reply48-mark.svg" width={36} height={36} alt=""/>{APP_NAME}</span>}
