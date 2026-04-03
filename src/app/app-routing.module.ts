import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';


import { ResultComponent } from './result/result.component';
import { SetupComponent } from './setup/setup.component';


const routes: Routes = [
   { path: '', component:SetupComponent},
  {path: 'result', component: ResultComponent},
  {path: 'setup', component: SetupComponent}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
