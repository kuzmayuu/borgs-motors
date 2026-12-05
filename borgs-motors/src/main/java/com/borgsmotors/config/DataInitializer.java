package com.borgsmotors.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.borgsmotors.model.Branch;
import com.borgsmotors.model.BusinessInfo;
import com.borgsmotors.model.ContactNumber;
import com.borgsmotors.repository.BranchRepository;
import com.borgsmotors.repository.BusinessInfoRepository;
import com.borgsmotors.repository.ContactNumberRepository;

/**
 * Fills the XAMPP database with the client's information the first time the app
 * runs (only when a table is empty). After that, edit the rows in phpMyAdmin.
 * Plain ASCII characters are used on purpose so any XAMPP charset stores them safely.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final BusinessInfoRepository businessRepo;
    private final ContactNumberRepository contactRepo;
    private final BranchRepository branchRepo;

    public DataInitializer(BusinessInfoRepository businessRepo, ContactNumberRepository contactRepo,
                           BranchRepository branchRepo) {
        this.businessRepo = businessRepo;
        this.contactRepo = contactRepo;
        this.branchRepo = branchRepo;
    }

    @Override
    public void run(String... args) {
        if (businessRepo.count() == 0) {
            businessRepo.save(new BusinessInfo(
                    "Borg's Motors",
                    "Borg's Motor Parts & Accessories",
                    "Ride ready. Request your parts online.",
                    "Browse motorcycle parts and accessories, then send an order request. "
                            + "Our Davao City branches will contact you to confirm availability, payment and pickup.",
                    "Davao City",
                    "borgs.motorcycleparts@gmail.com",
                    "Borg's Motor Parts & Accessories",
                    "https://www.facebook.com/profile.php?id=100075806245685",
                    """
                    Borg's Motorcycle Parts & Accessories is a locally established motorcycle parts and accessories shop in Davao City that started its journey after the COVID-19 pandemic. What began as a business venture has grown into a trusted destination for motorcycle riders looking for quality parts, accessories, and reliable automotive products.

                    Through dedication, hard work, and commitment to customer satisfaction, Borg's continues to expand its reach with three branches located in Quimpo Boulevard, Matina Aplaya, and Cabantian, Davao City.

                    Today, we strive to provide customers with quality products, dependable service, and a convenient shopping experience. Whether you're maintaining, repairing, or upgrading your motorcycle, Borg's is here to help keep you moving."""));
        }
        if (contactRepo.count() == 0) {
            contactRepo.save(new ContactNumber("0956 150 6729", "Globe"));
            contactRepo.save(new ContactNumber("0916 374 1398", "Globe"));
            contactRepo.save(new ContactNumber("0969 161 0036", "Smart"));
            contactRepo.save(new ContactNumber("0981 637 4138", "Smart"));
        }
        if (branchRepo.count() == 0) {
            // hours are null because the client has not provided them yet
            branchRepo.save(new Branch("Quimpo",
                    "Borg's Motorcycle Parts & Accessories - Quimpo Branch",
                    "Door 2, Coronet Building, Quimpo Blvd, Davao City",
                    "https://maps.app.goo.gl/idSQBCm2vvqFvymE8", null));
            branchRepo.save(new Branch("Matina Aplaya",
                    "Borg's Motor Parts & Accessories & Borg's Battery and Tires Care Center - Matina Aplaya Branch",
                    "Maharlika Village, Matina Aplaya, Davao City",
                    "https://maps.app.goo.gl/zEXFuYZpof6TEPyJ7", null));
            branchRepo.save(new Branch("Cabantian",
                    "Decoy Borg's Motor Parts & Accessories - Cabantian Branch",
                    "Cabantian, Davao City",
                    "https://maps.app.goo.gl/s77H6WegbKNeCM5k6", null));
        }
    }
}
