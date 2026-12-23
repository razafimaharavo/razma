import {
  LayoutDashboard,
  Layers,
  Users,
  Settings,
  Maximize2,
  ShieldCheck,
  Terminal,
  Zap,
  LockKeyhole,
  Activity,
} from "lucide-react";
export function Art({ a }: { a: string[] }) {
  return (
    <div className="art" aria-hidden="true" dir="ltr">
      <div className="orbit" />
      <div className="orbit second" />
      <div className="window">
        <div className="bar">
          <i>● ● ●</i> workspace / {a[0]} <Maximize2 />
        </div>
        <div className="flex">
          <div className="rail">
            <b>R.</b>
            <LayoutDashboard />
            <Layers />
            <Users />
            <Settings />
          </div>
          <div className="screen grow">
            <div className="flex items-center justify-between">
              <strong>{a[0]}</strong>
              <small>● {a[1]}</small>
            </div>
            <div className="flex gap-2 my-3">
              <div>
                <Zap />
                {a[2]}
                <b>{a[3]}</b>
              </div>
              <div>
                <LockKeyhole />
                {a[4]}
                <b>{a[5]}</b>
              </div>
            </div>
            <div className="chart">
              <Activity />
              {a[6]}
              <div className="bars">
                {[32, 49, 40, 67, 53, 79, 64, 94, 80, 100, 90, 97].map(
                  (h, i) => (
                    <i key={i} style={{ height: h + "%" }} />
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="code">
        <div className="flex items-center gap-2">
          <Terminal />
          core.service.ts <span>•••</span>
        </div>
        <code>
          <b>const</b> solution = {"{"}
          <br />
          &nbsp; architecture: <em>&apos;scalable&apos;</em>,<br />
          &nbsp; security: <b>true</b>,<br />
          &nbsp; quality: <em>&apos;production&apos;</em>
          <br />
          {"}"}
        </code>
      </div>
      <div className="badge">
        <ShieldCheck />
        {a[7]}
      </div>
    </div>
  );
}
